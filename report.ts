/*
 * REPORT · what the client receives.
 * This module formats the analysis findings into a readable Markdown report.
 * The report starts with a clear verdict, then lists the key numbers
 * (direction, confidence, price, etc.), and finally provides the evidence
 * sources that support each claim.
 */
export type Findings = {
  // Short title that summarises the overall verdict, e.g. "Long signal" or "No clear direction"
  title: string;
  // Human‑readable bullet points that contain the main numbers or statements
  points: string[];
  // URLs or references that back up the points; rendered as a list after the points
  evidence: string[];
  // Optional raw data that callers may want to inspect (not rendered directly)
  data?: unknown;
  // 30‑day trend description (e.g. "Upward trend over the last 30 days")
  trend30?: string;
  // Fear & Greed index value (e.g. "Fear: 12")
  fng?: string;
};

/**
 * Render a Findings object as Markdown.
 *
 * Structure:
 *   ## <title>
 *
 *   - <point 1>
 *   - <point 2>
 *   ...
 *
 *   **Evidence**
 *   - <evidence 1>
 *   - <evidence 2>
 *   ...
 *
 *   **Risk Warning**
 *   - No profit guarantees. Trading involves risk.
 *
 *   **30‑Day Trend**
 *   - <trend30>
 *
 *   **Fear & Greed Index**
 *   - <fng>
 */
export function render(f: Findings): string {
  const header = `## ${f.title}`;
  const points = f.points.map(p => `- ${p}`).join("\n");
  const evidenceHeader = f.evidence.length ? "\n**Evidence**" : "";
  const evidence = f.evidence.map(e => `- ${e}`).join("\n");
  const risk = "\n**Risk Warning**\n- No profit guarantees. Trading involves risk.";
  const trend = f.trend30 ? `\n**30‑Day Trend**\n- ${f.trend30}` : "";
  const fng = f.fng ? `\n**Fear & Greed Index**\n- ${f.fng}` : "";
  return [header, "", points, evidenceHeader, evidence, risk, trend, fng]
    .filter(Boolean)
    .join("\n");
}
