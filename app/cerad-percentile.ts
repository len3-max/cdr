// Standard normal CDF (Abramowitz–Stegun 26.2.17; absolute error < 7.5e-8).
// Use the original z-score, never the clipped chart position.
export function zScorePercentile(z: number): number {
  if (z === 0) return 50;
  const x = Math.abs(z);
  const t = 1 / (1 + 0.2316419 * x);
  const tail = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI)
    * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return 100 * (z < 0 ? tail : 1 - tail);
}

export function formatPercentile(z: number): string {
  const percentile = zScorePercentile(z);
  if (percentile < 0.1) return "<0.1%";
  if (percentile > 99.9) return ">99.9%";
  return `${percentile.toFixed(1)}%`;
}
