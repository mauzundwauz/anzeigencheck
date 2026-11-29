import type { Finding, RiskLevel } from "./types";

export const MEDIUM_FROM = 25;
export const HIGH_FROM = 50;

/** Sums finding weights into a 0..100 score and a traffic-light level. */
export function scoreFindings(findings: Finding[]): { score: number; level: RiskLevel } {
  const raw = findings.reduce((sum, f) => sum + f.weight, 0);
  const score = Math.max(0, Math.min(100, raw));
  const level: RiskLevel = score >= HIGH_FROM ? "high" : score >= MEDIUM_FROM ? "medium" : "low";
  return { score, level };
}

/** Highest weight first, so clients can show the top reasons. */
export function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => b.weight - a.weight);
}
