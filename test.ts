/*
 * TEST · runs your method on a real example, without Elyra.
 * Run it with: npm test
 * This version runs the method on three realistic requests and prints the results.
 */
import { run } from "./method.js";

async function main() {
  const requests = [
    "BTC next 1 hour",
    "ETH next 4 hours",
    "SOL next 24 hours",
  ];

  for (const req of requests) {
    console.log(`\nRequest: ${req}`);
    try {
      const result = await run(req);
      console.log(result);
    } catch (err) {
      console.error(`Error processing ${req}:`, err);
    }
  }
}

main();