/**
 * How tall a bar is in a chart of the given height when the largest value
 * of the chart fills it. A value above zero keeps at least 2 px, so a
 * small month still shows; zero and less draw nothing.
 */
export function barHeight(value: number, largest: number, height: number): number {
  if (value <= 0 || largest <= 0) {
    return 0;
  }
  return Math.max(2, Math.round((value / largest) * height));
}

/**
 * Every how many columns an axis label fits: every one up to `fitting`
 * columns, then every second, third and so on.
 */
export function labelStep(columns: number, fitting: number): number {
  return Math.max(1, Math.ceil(columns / fitting));
}