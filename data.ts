/*
 * DATA · where your agent's information comes from.
 * This module gathers the live data needed for a signal:
 *   • latest price and 24h volume from CoinGecko
 *   • recent candles (open, high, low, close, volume) from Hyperliquid
 *   • current fear‑and‑greed sentiment
 *   • top of the order‑book (best bid and ask) from Hyperliquid
 * All calls are public and require no API key. Errors are thrown with a clear
 * message so the agent never continues with guessed values.
 */

import { fetch } from "node-fetch";

export type Candle = {
  time: number; // epoch ms of candle open
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type OrderBook = {
  bestBid: { price: number; size: number } | null;
  bestAsk: { price: number; size: number } | null;
};

export type Data = {
  request: string;
  fetchedAt: string;
  asset: string;
  priceUsd: number;
  volume24hUsd: number;
  candles: Candle[];
  sentiment: { value: number; classification: string };
  orderBook: OrderBook;
};

// Helper to parse JSON safely
async function safeJson(response: Response) {
  if (!response.ok) {
    const txt = await response.text();
    throw new Error(`HTTP ${response.status} ${response.statusText}: ${txt}`);
  }
  return response.json();
}

// Fetch latest price and 24h volume from CoinGecko
async function fetchCoinGecko(asset: string): Promise<{ priceUsd: number; volume24hUsd: number }> {
  const idMap: Record<string, string> = { BTC: "bitcoin", ETH: "ethereum", SOL: "solana" };
  const id = idMap[asset.toUpperCase()];
  if (!id) throw new Error(`CoinGecko: unknown asset ${asset}`);
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd&include_24hr_vol=true`;
  const data = await safeJson(await fetch(url));
  const info = data[id];
  if (!info || typeof info.usd !== "number" || typeof info.usd_24h_vol !== "number") {
    throw new Error(`CoinGecko response missing fields for ${asset}`);
  }
  return { priceUsd: info.usd, volume24hUsd: info.usd_24h_vol };
}

// Fetch recent candles from Hyperliquid (default to 4‑hour interval, last 20 candles)
async function fetchHyperliquidCandles(asset: string, interval = "4h", count = 20): Promise<Candle[]> {
  const now = Date.now();
  const msPer = { "1m": 60_000, "5m": 300_000, "15m": 900_000, "1h": 3_600_000, "4h": 14_400_000, "1d": 86_400_000 }[interval];
  if (!msPer) throw new Error(`Invalid interval ${interval}`);
  const start = now - msPer * count;
  const body = {
    type: "candleSnapshot",
    req: { coin: asset.toUpperCase(), interval, startTime: start, endTime: now },
  };
  const resp = await safeJson(
    await fetch("https://api.hyperliquid.xyz/info", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
  if (!Array.isArray(resp)) throw new Error(`Hyperliquid candles response not an array for ${asset}`);
  return resp.map((c: any) => {
    if (typeof c.t !== "number" || typeof c.o !== "string" || typeof c.h !== "string" || typeof c.l !== "string" || typeof c.c !== "string" || typeof c.v !== "string") {
      throw new Error(`Malformed candle data for ${asset}`);
    }
    return {
      time: c.t,
      open: Number(c.o),
      high: Number(c.h),
      low: Number(c.l),
      close: Number(c.c),
      volume: Number(c.v),
    } as Candle;
  });
}

// Fetch current fear & greed index
async function fetchSentiment(): Promise<{ value: number; classification: string }> {
  const url = "https://api.alternative.me/fng/?limit=1";
  const data = await safeJson(await fetch(url));
  if (!data.data || !Array.isArray(data.data) || data.data.length === 0) {
    throw new Error("Fear & Greed response missing data");
  }
  const entry = data.data[0];
  const value = Number(entry.value);
  const classification = entry.value_classification;
  if (isNaN(value) || typeof classification !== "string") {
    throw new Error("Invalid sentiment fields");
  }
  return { value, classification };
}

// Fetch best bid/ask from Hyperliquid order book
async function fetchOrderBook(asset: string): Promise<OrderBook> {
  const body = { type: "l2Book", coin: asset.toUpperCase() };
  const resp = await safeJson(
    await fetch("https://api.hyperliquid.xyz/info", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
  if (!resp.levels || !Array.isArray(resp.levels) || resp.levels.length < 2) {
    throw new Error(`Order book response malformed for ${asset}`);
  }
  const bestBidRaw = resp.levels[0][0];
  const bestAskRaw = resp.levels[1][0];
  const bestBid = bestBidRaw ? { price: Number(bestBidRaw.px), size: Number(bestBidRaw.sz) } : null;
  const bestAsk = bestAskRaw ? { price: Number(bestAskRaw.px), size: Number(bestAskRaw.sz) } : null;
  return { bestBid, bestAsk };
}

export async function fetchData(request: string): Promise<Data> {
  // Expect request like "BTC next 3 days" – we only need the asset symbol.
  const assetMatch = request.match(/\b([A-Za-z]{3,5})\b/);
  if (!assetMatch) throw new Error(`Could not parse asset from request: ${request}`);
  const asset = assetMatch[1].toUpperCase();

  const [priceInfo, candles, sentiment, orderBook] = await Promise.all([
    fetchCoinGecko(asset),
    fetchHyperliquidCandles(asset),
    fetchSentiment(),
    fetchOrderBook(asset),
  ]);

  return {
    request,
    fetchedAt: new Date().toISOString(),
    asset,
    priceUsd: priceInfo.priceUsd,
    volume24hUsd: priceInfo.volume24hUsd,
    candles,
    sentiment,
    orderBook,
  };
}
