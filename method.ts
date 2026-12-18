/*
 * METHOD · the heart of your agent: what it does with the data.
 * This implementation analyses the latest candles to decide a short‑term
 * direction (long / short / none) based on 20‑ and 50‑period moving
 * averages.  It also reports the current fear‑and‑greed sentiment and
 * the best bid/ask from the order book.  The result is a concise
 * markdown report that the client can read directly.
 */
import { fetchData } from "./data.js";
import { render, type Findings } from "./report.js";

// Helper: simple moving average of an array of numbers
function movingAverage(values: number[], period: number): number | null {
  if (values.length < period) return null;
  const sum = values.slice(-period).reduce((a, b) => a + b, 0);
  return sum / period;
}

export async function run(request: string): Promise<string> {
  const data = await fetchData(request);

  // Extract close prices from candles
  const closes = data.candles.map(c => c.close);
  const ma20 = movingAverage(closes, 20);
  const ma50 = movingAverage(closes, 50);
  const lastClose = closes[closes.length - 1];

  let direction: "long" | "short" | "none" = "none";
  if (ma20 !== null && ma50 !== null) {
    if (lastClose > ma20 && ma20 > ma50) direction = "long";
    else if (lastClose < ma20 && ma20 < ma50) direction = "short";
  }

  const confidence = direction === "none" ? 0.3 : 0.6;

  const findings: Findings = {
    title: `Signal for ${data.asset}`,
    points: [
      `Direction: **${direction.toUpperCase()}**`,
      `Last close: $${lastClose.toFixed(2)}`,
      `20‑period MA: ${ma20 !== null ? `$${ma20.toFixed(2)}` : "N/A"}`,
      `50‑period MA: ${ma50 !== null ? `$${ma50.toFixed(2)}` : "N/A"}`,
      `Confidence: ${(confidence * 100).toFixed(0)}%`,
      `Fear & Greed: ${data.sentiment.classification} (${data.sentiment.value})`,
      `Best bid: ${data.orderBook.bestBid ? data.orderBook.bestBid.price.toFixed(2) : "N/A"}`,
      `Best ask: ${data.orderBook.bestAsk ? data.orderBook.bestAsk.price.toFixed(2) : "N/A"}`,
    ],
    evidence: [
      `Candles fetched: ${data.candles.length}`,
      `Sentiment fetched at ${data.fetchedAt}`,
    ],
    data,
  };

  return render(findings);
}
