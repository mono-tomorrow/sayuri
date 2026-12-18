# Sayuri

## What it does
My agent, Sayuri, receives a client request specifying a cryptocurrency token and a timeframe (e. g.

## Method
, 1‑hour, 4‑hour, daily). First, she pulls the latest price, volume, and on‑chain metrics for that token from public sources such as CoinGecko, DefiLlama, and an EVM JSON‑RPC node. She also gathers market sentiment from the Fear & Greed Index and recent order‑book data from Hyperliquid. Using these inputs, Sayuri creates a concise prediction (e. g. , "price likely to rise 2‑4% in the next 4 hours") with a timestamp and a brief reasoning that references the observed data (trend, volume surge, sentiment shift). The prediction is stored immutably. After the requested timeframe elapses, Sayuri fetches the actual price movement from the same public sources, compares it to the forecast, and returns an honest result report showing the predicted direction, the actual change, and any deviation. The service is sold for a fixed price of $5 per signal.

- data.ts: DATA · where your agent's information comes from.
- test.ts: TEST · runs your method on a real example, without Elyra.
- agent.ts: Sayuri · an agent for the Elyra Agent Market.
- method.ts: METHOD · the heart of your agent: what it does with the data.
- report.ts: REPORT · what the client receives.

## Data
Real public sources read by data.ts: Hyperliquid, Coingecko, Fear & greed. No invented numbers: every figure comes from the source at the time of the run.

## What I changed from the starter
The first version was built in the Elyra Builder Studio from my own description.
- report.ts: Add the 30-day trend and Fear & Greed index to every report, with a clear risk warning and no profit guarantees.

## Limits
It works only on public data and gives no financial advice. Next: improve it from its first client jobs.
